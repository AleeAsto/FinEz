begin;

alter table public."user"
  add column dni text unique check (dni ~ '^[0-9]{8}$'),
  add column must_change_password boolean not null default false,
  add column customer_provisioning_key uuid unique,
  add column customer_provisioned_by uuid references public."user"(user_id) on delete restrict;

-- Only previously verified, unambiguous associations can supply an existing account's DNI.
with candidates as (
 select user_id, min(document_number) dni from public.customer
 where user_id is not null and document_type='DNI' and document_number ~ '^[0-9]{8}$'
 group by user_id having count(distinct document_number)=1
), unambiguous as (
 select * from candidates c where not exists(select 1 from candidates other where other.dni=c.dni and other.user_id<>c.user_id)
)
update public."user" u set dni=c.dni from unambiguous c where u.user_id=c.user_id;

create or replace function private.on_auth_user_created() returns trigger
language plpgsql security definer set search_path='' as $$
declare reviewer uuid; account_dni text:=new.raw_app_meta_data->>'customer_dni';
begin
 insert into public."user"(user_id,first_name,last_name,phone,dni,must_change_password,customer_provisioning_key,customer_provisioned_by)
 values(new.id,coalesce(new.raw_user_meta_data->>'first_name',''),coalesce(new.raw_user_meta_data->>'last_name',''),
  nullif(new.raw_user_meta_data->>'phone',''),account_dni,account_dni is not null,
  (new.raw_app_meta_data->>'customer_provisioning_key')::uuid,(new.raw_app_meta_data->>'customer_provisioned_by')::uuid);
 if new.raw_user_meta_data ? 'initial_store' then
  reviewer:=(new.raw_app_meta_data->>'provisioned_by')::uuid;
  perform private.insert_store(new.id,new.raw_user_meta_data->'initial_store',(new.raw_user_meta_data->>'registration_key')::uuid,reviewer);
 end if;
 return new;
end $$;

-- A temporary password may read its own profile, but grants no business/financial access.
create or replace function private.active_user() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public."user" where user_id=auth.uid() and status='ACTIVE' and not must_change_password);
$$;
create or replace function private.global_admin() returns boolean language sql stable security definer set search_path='' as $$
 select private.active_user() and exists(select 1 from public."user" where user_id=auth.uid() and is_global_admin);
$$;
create or replace function private.assert_merchant(sid uuid) returns void language plpgsql set search_path='' as $$
begin
 perform 1 from public.store where id=sid and status='ACTIVE' for share;
 if not found then raise exception 'Negocio no autorizado o inactivo.' using errcode='42501'; end if;
 perform 1 from public.store_memberships where store_id=sid and user_id=auth.uid() and status='ACTIVE' for share;
 if not found then raise exception 'No administras este negocio.' using errcode='42501'; end if;
 perform 1 from public."user" where user_id=auth.uid() and status='ACTIVE' and not must_change_password for share;
 if not found then raise exception 'Completa el cambio de contraseña o revisa el estado de tu cuenta.' using errcode='42501'; end if;
end $$;
drop policy profile_read on public."user";
create policy profile_read on public."user" for select to authenticated using (user_id=auth.uid() or private.global_admin());

create function public.customer_identity_lookup(sid uuid,document text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare identity public."user"; existing public.customer;
begin
 perform private.assert_merchant(sid);
 if document !~ '^[0-9]{8}$' or document is null then raise exception 'Ingresa un DNI de ocho dígitos.' using errcode='22023'; end if;
 select * into existing from public.customer where store_id=sid and document_type='DNI' and document_number=document;
 select * into identity from public."user" where dni=document;
 if identity.user_id is null and exists(select 1 from public.customer where document_type='DNI' and document_number=document and user_id is not null) then
  raise exception 'Este DNI tiene asociaciones anteriores que requieren revisión del administrador global.' using errcode='22023';
 end if;
 if identity.user_id is not null and identity.status<>'ACTIVE' then raise exception 'La cuenta está deshabilitada. Contacta al administrador global.' using errcode='22023'; end if;
 return jsonb_build_object('exists',identity.user_id is not null,'customerId',existing.id,'linked',existing.user_id is not null,
  'name',case when identity.user_id is not null then trim(identity.first_name||' '||identity.last_name) else existing.full_name end,
  'phone',case when identity.user_id is not null then identity.phone else existing.phone end,
  'email',case when existing.id is not null then existing.email else null end);
end $$;

create function public.check_customer_registration(sid uuid,details jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare c public.credit_conditions;
begin
 perform private.assert_merchant(sid);
 c:=jsonb_populate_record(null::public.credit_conditions,details->'conditions');
 if c.credit_limit is null or c.credit_limit<=0 or c.credit_limit>=10000000000 then
  raise exception 'El límite de crédito debe ser positivo y menor que 10000000000.' using errcode='22023';
 end if;
 perform private.checked_cap(c.currency,
  private.rate_tea(c.comp_rate_type,c.comp_rate_value,c.comp_period_days,c.comp_capitalization_days),
  private.rate_tea(c.mora_rate_type,c.mora_rate_value,c.mora_period_days,c.mora_capitalization_days),clock_timestamp());
end $$;

-- Auth account creation is performed through the server's Auth Admin API. This RPC
-- atomically saves the local credit file and associates only this store's customer.
create function public.register_customer_by_dni(sid uuid,details jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare identity public."user"; existing public.customer; cid uuid; canonical jsonb; account_email text;
begin
 perform private.assert_merchant(sid);
 select * into identity from public."user" where dni=details->>'document_number' for update;
 if not found or identity.status<>'ACTIVE' then raise exception 'No hay una cuenta activa para este DNI.' using errcode='22023'; end if;
 select * into existing from public.customer where store_id=sid and document_type='DNI' and document_number=identity.dni for update;
 if existing.id is not null and (details->>'id')::uuid is distinct from existing.id then
  raise exception 'Este cliente ya está registrado en el negocio. Abre su ficha para editarlo.' using errcode='22023';
 end if;
 if details ? 'id' then
  perform 1 from public.customer where id=(details->>'id')::uuid and store_id=sid and document_number=identity.dni
   and (user_id is null or user_id=identity.user_id) for update;
  if not found then raise exception 'La ficha no corresponde a este DNI.' using errcode='22023'; end if;
 end if;
 select email into account_email from auth.users where id=identity.user_id;
 canonical:=details||jsonb_build_object('full_name',coalesce(nullif(trim(identity.first_name||' '||identity.last_name),''),details->>'full_name'),
  'phone',coalesce(nullif(identity.phone,''),details->>'phone'),'email',account_email);
 cid:=private.save_customer(sid,canonical);
 update public.customer set user_id=identity.user_id where id=cid and store_id=sid;
 return jsonb_build_object('id',cid);
end $$;

-- Prevent the legacy financial endpoint from changing an already-linked identity.
create function private.protect_customer_identity() returns trigger language plpgsql set search_path='' as $$
begin
 if old.user_id is not null and (new.document_number is distinct from old.document_number or new.document_type is distinct from old.document_type
  or new.user_id is distinct from old.user_id) then
  raise exception 'No se puede cambiar la identidad de una ficha vinculada.' using errcode='22023';
 end if;
 return new;
end $$;
create trigger customer_identity_immutable before update on public.customer for each row execute function private.protect_customer_identity();

-- An unused store file may be removed; contracts and cut snapshots remain immutable.
create or replace function private.conditions_history() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='DELETE' then
  if not exists(select 1 from public.credit_sale where customer_id=old.customer_id)
   and not exists(select 1 from public.payment_statement where customer_id=old.customer_id)
   and not exists(select 1 from public.payment where customer_id=old.customer_id) then return old; end if;
 elsif (to_jsonb(new)-'valid_until')=(to_jsonb(old)-'valid_until') and old.valid_until is null and new.valid_until>old.valid_from then
  return new;
 end if;
 raise exception 'Solo se permite cerrar la vigencia de condiciones históricas.' using errcode='22023';
end $$;

create function public.delete_customer_file(sid uuid,cid uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform private.assert_merchant(sid);
 perform 1 from public.customer where id=cid and store_id=sid for update;
 if not found then raise exception 'Cliente no encontrado.' using errcode='22023'; end if;
 if exists(select 1 from public.credit_sale where customer_id=cid) or exists(select 1 from public.payment_statement where customer_id=cid)
  or exists(select 1 from public.payment where customer_id=cid) then
  raise exception 'La ficha tiene movimientos o cortes. Desactívala para conservar el historial.' using errcode='22023';
 end if;
 delete from public.credit_conditions where customer_id=cid and store_id=sid;
 delete from public.customer where id=cid and store_id=sid;
end $$;

-- Preserve the existing workspace calculation and enrich only its authorized files.
alter function public.financial_workspace(uuid,uuid) set schema private;
create function public.financial_workspace(sid uuid,cid uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare workspace jsonb; customers jsonb;
begin
 workspace:=private.financial_workspace(sid,cid);
 select coalesce(jsonb_agg(item||jsonb_build_object('email',coalesce(c.email,''),'portalLinked',c.user_id is not null)),'[]'::jsonb)
 into customers from jsonb_array_elements(workspace->'customers') item
 join public.customer c on c.id=(item->>'id')::uuid and c.store_id=sid;
 return jsonb_set(workspace,'{customers}',customers);
end $$;
revoke all on function private.financial_workspace(uuid,uuid),private.protect_customer_identity() from public,anon,authenticated;
revoke all on function public.customer_identity_lookup(uuid,text),public.check_customer_registration(uuid,jsonb),public.register_customer_by_dni(uuid,jsonb),public.delete_customer_file(uuid,uuid),public.financial_workspace(uuid,uuid) from public,anon;
grant execute on function public.customer_identity_lookup(uuid,text),public.check_customer_registration(uuid,jsonb),public.register_customer_by_dni(uuid,jsonb),public.delete_customer_file(uuid,uuid),public.financial_workspace(uuid,uuid) to authenticated;

commit;
