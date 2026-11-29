begin;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public."user" (
  user_id uuid primary key references auth.users(id) on delete restrict,
  first_name text not null default '' check (length(first_name) <= 120),
  last_name text not null default '' check (length(last_name) <= 120),
  phone text,
  is_global_admin boolean not null default false,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.store (
  id uuid primary key default gen_random_uuid(),
  commercial_name text not null check (length(trim(commercial_name)) between 2 and 120),
  legal_name text check (length(legal_name) <= 160),
  ruc text unique check (ruc ~ '^[0-9]{11}$'),
  business_type text not null check (length(business_type) between 2 and 120),
  phone text not null check (length(phone) between 7 and 20),
  address text check (length(address) <= 240),
  default_currency text not null default 'PEN' check (default_currency in ('PEN','USD')),
  status text not null default 'PENDING_APPROVAL' check (status in ('PENDING_APPROVAL','ACTIVE','INACTIVE')),
  registration_key uuid not null unique,
  created_by uuid not null references public."user"(user_id) on delete restrict,
  reviewed_by uuid references public."user"(user_id) on delete restrict,
  reviewed_at timestamptz,
  activated_at timestamptz,
  deactivated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.store_memberships (
  store_id uuid not null references public.store(id) on delete restrict,
  user_id uuid not null references public."user"(user_id) on delete restrict,
  role text not null default 'STORE_ADMIN' check (role = 'STORE_ADMIN'),
  status text not null default 'PENDING_APPROVAL' check (status in ('PENDING_APPROVAL','ACTIVE','INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (store_id,user_id)
);
create index memberships_user on public.store_memberships(user_id,store_id);

create table public.customer (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.store(id) on delete restrict,
  user_id uuid references public."user"(user_id) on delete restrict,
  full_name text not null,
  document_type text,
  document_number text,
  email text,
  phone text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id,store_id),
  unique (store_id,document_type,document_number)
);
create unique index customer_verified_identity on public.customer(store_id,user_id) where user_id is not null;
create index customer_user on public.customer(user_id,store_id);

create function private.active_user() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public."user" where user_id = auth.uid() and status = 'ACTIVE');
$$;
create function private.global_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public."user" where user_id = auth.uid() and status = 'ACTIVE' and is_global_admin);
$$;
create function private.merchant(sid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.active_user() and exists(select 1 from public.store_memberships m join public.store s on s.id=m.store_id
    where m.store_id=sid and m.user_id=auth.uid() and m.status='ACTIVE' and s.status='ACTIVE');
$$;
create function private.can_read_store(sid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.active_user() and (private.global_admin() or
    exists(select 1 from public.store_memberships where store_id=sid and user_id=auth.uid() and status <> 'INACTIVE') or
    exists(select 1 from public.customer c join public.store s on s.id=c.store_id
      where c.store_id=sid and c.user_id=auth.uid() and c.status='ACTIVE' and s.status in ('ACTIVE','INACTIVE')));
$$;

alter table public."user" enable row level security;
alter table public.store enable row level security;
alter table public.store_memberships enable row level security;
alter table public.customer enable row level security;
revoke all on public."user", public.store, public.store_memberships, public.customer from anon, authenticated;
grant select on public."user", public.store, public.store_memberships, public.customer to authenticated;
create policy profile_read on public."user" for select to authenticated using (private.active_user() and (user_id=auth.uid() or private.global_admin()));
create policy store_read on public.store for select to authenticated using (private.can_read_store(id));
create policy membership_read on public.store_memberships for select to authenticated using (private.active_user() and (user_id=auth.uid() or private.global_admin()));
create policy customer_read on public.customer for select to authenticated using (private.active_user() and
  (private.merchant(store_id) or (user_id=auth.uid() and status='ACTIVE' and exists(select 1 from public.store where id=store_id and status in ('ACTIVE','INACTIVE')))));

create function private.store_dto(s public.store) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('id',s.id,'commercialName',s.commercial_name,'legalName',coalesce(s.legal_name,''),
    'ruc',coalesce(s.ruc,''),'businessType',s.business_type,'phone',s.phone,'address',coalesce(s.address,''),
    'currency',s.default_currency,'status',s.status);
$$;

create function public.access_contexts() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(context order by context->>'id'),'[]'::jsonb) from (
    select jsonb_build_object('id','global','role','SYSTEM_ADMIN','store',null) context where private.global_admin()
    union all
    select jsonb_build_object('id','merchant:'||s.id,'role','STORE_ADMIN','store',private.store_dto(s))
      from public.store s join public.store_memberships m on m.store_id=s.id
      where private.active_user() and m.user_id=auth.uid() and m.status='ACTIVE' and s.status='ACTIVE'
    union all
    select jsonb_build_object('id','customer:'||c.id,'role','CUSTOMER','store',private.store_dto(s),'customerId',c.id)
      from public.customer c join public.store s on s.id=c.store_id
      where private.active_user() and c.user_id=auth.uid() and c.status='ACTIVE' and s.status in ('ACTIVE','INACTIVE')
  ) authorized;
$$;

create function public.admin_registrations() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.global_admin() then raise exception 'Acceso denegado' using errcode='42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('store',private.store_dto(s),
    'owner',jsonb_build_object('firstName',u.first_name,'lastName',u.last_name,'email',a.email),
    'requestedAt',s.created_at,'activatedAt',s.activated_at,'deactivatedAt',s.deactivated_at,'updatedAt',s.updated_at)
    order by s.created_at,s.id),'[]'::jsonb)
    from public.store s join lateral (select user_id from public.store_memberships where store_id=s.id order by created_at,user_id limit 1) m on true
      join public."user" u on u.user_id=m.user_id join auth.users a on a.id=u.user_id
    );
end;
$$;

create function public.admin_update_store(sid uuid, details jsonb default null, enabled boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.global_admin() then raise exception 'Acceso denegado' using errcode='42501'; end if;
  perform 1 from public.store where id=sid for update;
  if not found then raise exception 'Negocio no encontrado' using errcode='P0002'; end if;
  if details is not null then
    update public.store set commercial_name=details->>'commercialName',legal_name=nullif(details->>'legalName',''),
      ruc=nullif(details->>'ruc',''),business_type=details->>'businessType',phone=details->>'phone',
      address=nullif(details->>'address',''),updated_at=now() where id=sid;
  end if;
  if enabled is not null then
    update public.store set status=case when enabled then 'ACTIVE' else 'INACTIVE' end,
      reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now(),
      activated_at=case when enabled and status <> 'ACTIVE' then now() else activated_at end,
      deactivated_at=case when not enabled and status <> 'INACTIVE' then now() else deactivated_at end where id=sid;
    if enabled then update public.store_memberships set status='ACTIVE',updated_at=now() where store_id=sid and status='PENDING_APPROVAL'; end if;
  end if;
end;
$$;

create function private.insert_store(owner_id uuid, details jsonb, request_key uuid, reviewer uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare sid uuid;
begin
  if reviewer is not null and not exists(select 1 from public."user" where user_id=reviewer and is_global_admin and status='ACTIVE') then
    raise exception 'Revisor no autorizado' using errcode='42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(request_key::text,0));
  select id into sid from public.store where registration_key=request_key and created_by=coalesce(reviewer,owner_id);
  if sid is not null then return sid; end if;
  insert into public.store(commercial_name,legal_name,ruc,business_type,phone,address,registration_key,created_by,status,reviewed_by,reviewed_at,activated_at)
    values(details->>'commercialName',nullif(details->>'legalName',''),nullif(details->>'ruc',''),details->>'businessType',details->>'phone',
      nullif(details->>'address',''),request_key,coalesce(reviewer,owner_id),case when reviewer is null then 'PENDING_APPROVAL' else 'ACTIVE' end,
      reviewer,case when reviewer is not null then now() end,case when reviewer is not null then now() end) returning id into sid;
  insert into public.store_memberships(store_id,user_id,status) values(sid,owner_id,case when reviewer is null then 'PENDING_APPROVAL' else 'ACTIVE' end);
  return sid;
end;
$$;

create function private.on_auth_user_created() returns trigger language plpgsql security definer set search_path = '' as $$
declare reviewer uuid;
begin
  insert into public."user"(user_id,first_name,last_name,phone) values(new.id,coalesce(new.raw_user_meta_data->>'first_name',''),coalesce(new.raw_user_meta_data->>'last_name',''),nullif(new.raw_user_meta_data->>'phone',''));
  if new.raw_user_meta_data ? 'initial_store' then
    reviewer := (new.raw_app_meta_data->>'provisioned_by')::uuid;
    perform private.insert_store(new.id,new.raw_user_meta_data->'initial_store',(new.raw_user_meta_data->>'registration_key')::uuid,reviewer);
  end if;
  return new;
end;
$$;
create trigger finez_auth_user_created after insert on auth.users for each row execute function private.on_auth_user_created();

insert into public."user"(user_id,first_name,last_name) select id,'','' from auth.users on conflict do nothing;

create function public.request_store(details jsonb, request_key uuid) returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if not private.active_user() then raise exception 'Acceso denegado' using errcode='42501'; end if;
  return private.insert_store(auth.uid(),details,request_key);
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.active_user(), private.global_admin(), private.merchant(uuid), private.can_read_store(uuid) to authenticated;
revoke all on function public.access_contexts(), public.admin_registrations(), public.admin_update_store(uuid,jsonb,boolean), public.request_store(jsonb,uuid) from public, anon;
grant execute on function public.access_contexts(), public.admin_registrations(), public.admin_update_store(uuid,jsonb,boolean), public.request_store(jsonb,uuid) to authenticated;

commit;
