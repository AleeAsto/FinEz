-- Financial model from docs/FinEz.erd. Identity migration must run first.

begin;

create extension if not exists btree_gist;

create table public.store_defaults (
  store_id uuid primary key not null,
  currency char(3) not null,
  credit_limit numeric(18,2) not null,
  max_installments smallint not null,
  cutoff_day smallint not null,
  cutoff_time time not null,
  payment_day smallint not null,
  comp_rate_type varchar(10) not null,
  comp_rate_value numeric(24,16) not null,
  comp_period_days smallint not null,
  comp_capitalization_days smallint,
  mora_rate_type varchar(10) not null,
  mora_rate_value numeric(24,16) not null,
  mora_period_days smallint not null,
  mora_capitalization_days smallint,
  updated_by uuid not null,
  updated_at timestamptz not null default now()
);

create table public.credit_conditions (
  id uuid primary key not null default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid not null,
  version integer not null,
  valid_from timestamptz not null,
  valid_until timestamptz,
  currency char(3) not null,
  credit_limit numeric(18,2) not null,
  max_installments smallint not null,
  cutoff_day smallint not null,
  cutoff_time time not null,
  payment_day smallint not null,
  comp_rate_type varchar(10) not null,
  comp_rate_value numeric(24,16) not null,
  comp_period_days smallint not null,
  comp_capitalization_days smallint,
  mora_rate_type varchar(10) not null,
  mora_rate_value numeric(24,16) not null,
  mora_period_days smallint not null,
  mora_capitalization_days smallint,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  rate_cap_id uuid not null,
  cap_validated_at timestamptz not null default now()
);

create table public.product_service (
  id uuid primary key not null default gen_random_uuid(),
  store_id uuid not null,
  item_type varchar(10) not null,
  code varchar(40),
  name varchar(120) not null,
  category varchar(80),
  description text,
  unit varchar(30) not null,
  brand varchar(80),
  supplier varchar(160),
  image_url text,
  cash_price numeric(18,2) not null,
  credit_price numeric(18,2) not null,
  allow_single_payment boolean not null default true,
  allow_installments boolean not null default false,
  status varchar(12) not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.credit_sale (
  id uuid primary key not null default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid not null,
  conditions_id uuid not null,
  code varchar(40) not null,
  purchased_at timestamptz not null,
  payment_mode varchar(16) not null,
  currency char(3) not null,
  total_sale_price numeric(18,2) not null,
  down_payment numeric(18,2) not null default 0,
  principal numeric(18,2) not null,
  price_basis varchar(10) not null,
  purchase_cutoff_at timestamptz not null,
  base_due_date date not null,
  grace_days integer not null,
  grace_interest numeric(18,2) not null,
  capitalized_principal numeric(18,2) not null,
  installments_count smallint not null,
  comp_tea numeric(30,20) not null,
  mora_tea numeric(30,20) not null,
  comp_ted numeric(30,20) not null,
  comp_tem numeric(30,20) not null,
  mora_ted numeric(30,20) not null,
  day_count_convention varchar(16) not null,
  calculation_version varchar(40) not null,
  calculation_snapshot jsonb not null,
  status varchar(12) not null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  rate_cap_id uuid not null,
  cap_validated_at timestamptz not null default now()
);

create table public.credit_sale_item (
  id uuid primary key not null default gen_random_uuid(),
  store_id uuid not null,
  sale_id uuid not null,
  product_id uuid not null,
  line_number smallint not null,
  name_snapshot varchar(120) not null,
  description_snapshot text,
  unit_snapshot varchar(30) not null,
  brand_snapshot varchar(80),
  supplier_snapshot varchar(160),
  quantity numeric(12,3) not null,
  cash_unit_price numeric(18,2) not null,
  credit_unit_price numeric(18,2) not null,
  applied_unit_price numeric(18,2) not null,
  line_total numeric(18,2) not null
);

create table public.payment_schedule (
  id uuid primary key not null default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid not null,
  sale_id uuid not null,
  installment_number smallint not null,
  due_date date not null,
  initial_balance numeric(18,2) not null,
  ordinary_interest numeric(18,2) not null,
  principal_amount numeric(18,2) not null,
  installment_amount numeric(18,2) not null,
  final_balance numeric(18,2) not null,
  status varchar(12) not null default 'PENDING',
  created_at timestamptz not null default now()
);

create table public.payment_statement (
  id uuid primary key not null default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid not null,
  cycle_month date not null,
  cutoff_at timestamptz not null,
  payment_date date not null,
  currency char(3) not null,
  principal_snapshot numeric(18,2) not null,
  interest_snapshot numeric(18,2) not null,
  total_snapshot numeric(18,2) not null,
  generated_at timestamptz not null default now()
);

create table public.statement_item (
  id uuid primary key not null default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid not null,
  statement_id uuid not null,
  schedule_id uuid not null,
  item_kind varchar(12) not null,
  due_date_snapshot date not null,
  calculation_days integer not null,
  principal_snapshot numeric(18,2) not null,
  ordinary_interest_snapshot numeric(18,2) not null,
  total_snapshot numeric(18,2) not null,
  comp_ted_snapshot numeric(30,20) not null,
  mora_ted_snapshot numeric(30,20) not null
);

create table public.payment (
  id uuid primary key not null default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid not null,
  code varchar(40) not null,
  payment_date date not null,
  currency char(3) not null,
  amount numeric(18,2) not null,
  method varchar(16) not null,
  reference varchar(120),
  idempotency_key uuid not null,
  received_by uuid not null,
  created_at timestamptz not null default now()
);

create table public.payment_allocations (
  id uuid primary key not null default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid not null,
  payment_id uuid not null,
  schedule_id uuid not null,
  concept varchar(32) not null,
  amount numeric(18,2) not null,
  base_amount numeric(18,2) not null,
  days_applied integer not null,
  applied_daily_rate numeric(30,20) not null,
  created_at timestamptz not null default now()
);

create table public.rate_cap (
  id uuid primary key not null default gen_random_uuid(),
  currency char(3) not null,
  valid_from date not null,
  valid_until date not null,
  max_compensatory_tea numeric(30,20) not null,
  max_moratory_tea numeric(30,20) not null,
  source_url text not null,
  source_reference varchar(160) not null,
  published_at date,
  created_by uuid not null,
  created_at timestamptz not null default now()
);

create unique index uq_product_service_id_store on public.product_service (id,store_id);

create unique index uq_credit_sale_id_store on public.credit_sale (id,store_id);

create unique index uq_credit_conditions_scope on public.credit_conditions (id,store_id,customer_id);

create unique index uq_credit_sale_scope on public.credit_sale (id,store_id,customer_id);

create unique index uq_payment_schedule_scope on public.payment_schedule (id,store_id,customer_id);

create unique index uq_payment_statement_scope on public.payment_statement (id,store_id,customer_id);

create unique index uq_payment_scope on public.payment (id,store_id,customer_id);

create unique index uq_conditions_version on public.credit_conditions (customer_id,version);

create unique index uq_sale_code on public.credit_sale (store_id,code);

create unique index uq_sale_line on public.credit_sale_item (sale_id,line_number);

create unique index uq_schedule_number on public.payment_schedule (sale_id,installment_number);

create unique index uq_statement_cycle on public.payment_statement (store_id,customer_id,cycle_month);

create unique index uq_statement_obligation on public.statement_item (statement_id,schedule_id);

create unique index uq_payment_code on public.payment (store_id,code);

create unique index uq_payment_idempotency on public.payment (store_id,idempotency_key);

create unique index uq_payment_concept on public.payment_allocations (payment_id,schedule_id,concept);

create index ix_schedule_due on public.payment_schedule (store_id,customer_id,due_date);

create index ix_sales_purchase on public.credit_sale (store_id,customer_id,purchased_at);

create index ix_payment_date on public.payment (store_id,customer_id,payment_date);

create unique index uq_rate_cap_id_currency on public.rate_cap (id,currency);

create unique index uq_rate_cap_currency_from on public.rate_cap (currency,valid_from);

alter table public.store_defaults add constraint financial_fk_5 foreign key (store_id) references public.store (id) on delete restrict on update restrict;

alter table public.store_defaults add constraint financial_fk_6 foreign key (store_id,updated_by) references public.store_memberships (store_id,user_id) on delete restrict on update restrict;

alter table public.credit_conditions add constraint financial_fk_9 foreign key (customer_id,store_id) references public.customer (id,store_id) on delete restrict on update restrict;

alter table public.credit_conditions add constraint financial_fk_10 foreign key (store_id,created_by) references public.store_memberships (store_id,user_id) on delete restrict on update restrict;

alter table public.product_service add constraint financial_fk_11 foreign key (store_id) references public.store (id) on delete restrict on update restrict;

alter table public.credit_sale add constraint financial_fk_12 foreign key (customer_id,store_id) references public.customer (id,store_id) on delete restrict on update restrict;

alter table public.credit_sale add constraint financial_fk_13 foreign key (conditions_id,store_id,customer_id) references public.credit_conditions (id,store_id,customer_id) on delete restrict on update restrict;

alter table public.credit_sale add constraint financial_fk_14 foreign key (store_id,created_by) references public.store_memberships (store_id,user_id) on delete restrict on update restrict;

alter table public.credit_sale_item add constraint financial_fk_15 foreign key (sale_id,store_id) references public.credit_sale (id,store_id) on delete restrict on update restrict;

alter table public.credit_sale_item add constraint financial_fk_16 foreign key (product_id,store_id) references public.product_service (id,store_id) on delete restrict on update restrict;

alter table public.payment_schedule add constraint financial_fk_17 foreign key (sale_id,store_id,customer_id) references public.credit_sale (id,store_id,customer_id) on delete restrict on update restrict;

alter table public.payment_statement add constraint financial_fk_18 foreign key (customer_id,store_id) references public.customer (id,store_id) on delete restrict on update restrict;

alter table public.statement_item add constraint financial_fk_19 foreign key (statement_id,store_id,customer_id) references public.payment_statement (id,store_id,customer_id) on delete restrict on update restrict;

alter table public.statement_item add constraint financial_fk_20 foreign key (schedule_id,store_id,customer_id) references public.payment_schedule (id,store_id,customer_id) on delete restrict on update restrict;

alter table public.payment add constraint financial_fk_21 foreign key (customer_id,store_id) references public.customer (id,store_id) on delete restrict on update restrict;

alter table public.payment add constraint financial_fk_22 foreign key (store_id,received_by) references public.store_memberships (store_id,user_id) on delete restrict on update restrict;

alter table public.payment_allocations add constraint financial_fk_23 foreign key (payment_id,store_id,customer_id) references public.payment (id,store_id,customer_id) on delete restrict on update restrict;

alter table public.payment_allocations add constraint financial_fk_24 foreign key (schedule_id,store_id,customer_id) references public.payment_schedule (id,store_id,customer_id) on delete restrict on update restrict;

alter table public.rate_cap add constraint financial_fk_25 foreign key (created_by) references public."user" (user_id) on delete restrict on update restrict;

alter table public.credit_conditions add constraint financial_fk_26 foreign key (rate_cap_id,currency) references public.rate_cap (id,currency) on delete restrict on update restrict;

alter table public.credit_sale add constraint financial_fk_27 foreign key (rate_cap_id,currency) references public.rate_cap (id,currency) on delete restrict on update restrict;
-- Informe (4), section 6.1: days 1..30, max 36, cash principal.
-- Convierte una tasa nominal o efectiva a TEA y valida su periodo y capitalización.
create function private.rate_tea(kind text, value numeric, period_days integer, capitalization_days integer)
returns numeric language plpgsql immutable set search_path='' as $$
begin
  if value is null or value < 0 or value > 9.9999999999999999 or period_days is null or period_days not in (1,30,60,90,180,360) then
    raise exception 'Tasa o periodo inválido.' using errcode='22023';
  end if;
  if kind='EFFECTIVE' and capitalization_days is null then return power((1+value)::numeric(80,50),360::numeric/period_days)-1; end if;
  if kind='NOMINAL' and capitalization_days in (1,30,60,90,180,360) and capitalization_days<=period_days and period_days%capitalization_days=0 then
    return power((1+value/(period_days::numeric/capitalization_days))::numeric(80,50),360::numeric/capitalization_days)-1;
  end if;
  raise exception 'Capitalización incompatible con el tipo o periodo de tasa.' using errcode='22023';
end $$;

alter table public.rate_cap add check (currency in ('PEN','USD') and valid_until>valid_from
  and max_compensatory_tea>0 and max_moratory_tea>0 and max_moratory_tea=round(max_compensatory_tea*0.15,20)
  and source_url ~ '^https://' and length(trim(source_reference))>0),
  add exclude using gist (currency with =, daterange(valid_from,valid_until,'[)') with &&);

alter table public.credit_conditions add check (currency in ('PEN','USD') and credit_limit>0 and credit_limit<10000000000
  and max_installments between 1 and 36 and cutoff_day between 1 and 30 and payment_day between 1 and 30
  and cutoff_day<>payment_day and version>0 and (valid_until is null or valid_until>valid_from)
  and private.rate_tea(comp_rate_type,comp_rate_value,comp_period_days,comp_capitalization_days)>=0
  and private.rate_tea(mora_rate_type,mora_rate_value,mora_period_days,mora_capitalization_days)>=0),
  add exclude using gist (customer_id with =, tstzrange(valid_from,valid_until,'[)') with &&);
create unique index conditions_current on public.credit_conditions(customer_id) where valid_until is null;
alter table public.store_defaults add check (currency in ('PEN','USD') and credit_limit>0 and credit_limit<10000000000
  and max_installments between 1 and 36 and cutoff_day between 1 and 30 and payment_day between 1 and 30 and cutoff_day<>payment_day
  and private.rate_tea(comp_rate_type,comp_rate_value,comp_period_days,comp_capitalization_days)>=0
  and private.rate_tea(mora_rate_type,mora_rate_value,mora_period_days,mora_capitalization_days)>=0);
alter table public.product_service add check (item_type in ('PRODUCT','SERVICE') and length(trim(name))>0 and length(trim(unit))>0
  and cash_price>0 and cash_price<100000000 and credit_price>=cash_price and credit_price<100000000
  and (allow_single_payment or allow_installments) and status in ('ACTIVE','INACTIVE')
  and (image_url is null or (length(image_url)<=255 and image_url ~ '^https://')));
create unique index product_code on public.product_service(store_id,code) where code is not null;
alter table public.credit_sale add check (payment_mode in ('SINGLE','INSTALLMENTS') and currency in ('PEN','USD') and price_basis='CASH'
  and total_sale_price>0 and down_payment>=0 and principal=total_sale_price-down_payment and principal>0
  and capitalized_principal=principal+grace_interest and grace_interest>=0 and grace_days>=0 and installments_count between 1 and 36
  and comp_tea>=0 and mora_tea>=0 and comp_ted>=0 and comp_tem>=0 and mora_ted>=0 and status in ('ACTIVE','PAID')
  and day_count_convention='30E/360');
alter table public.credit_sale_item add check (quantity>0 and cash_unit_price>0 and credit_unit_price>=cash_unit_price
  and applied_unit_price=cash_unit_price and line_total=round(quantity*applied_unit_price,2) and line_number>0);
alter table public.payment_schedule add check (initial_balance>=0 and ordinary_interest>=0 and principal_amount>0 and final_balance>=0
  and installment_amount=principal_amount+ordinary_interest and final_balance=initial_balance-principal_amount
  and status in ('PENDING','PAID') and installment_number between 1 and 36);
alter table public.payment_statement add check (currency in ('PEN','USD') and total_snapshot=principal_snapshot+interest_snapshot
  and principal_snapshot>=0 and interest_snapshot>=0 and extract(day from cycle_month)=1);
alter table public.statement_item add check (item_kind in ('CYCLE','ARREARS') and principal_snapshot>=0 and ordinary_interest_snapshot>=0
  and total_snapshot=principal_snapshot+ordinary_interest_snapshot and calculation_days>=0);
alter table public.payment add check (currency in ('PEN','USD') and amount>0 and amount<10000000000 and method in ('CASH','CARD','TRANSFER'));
alter table public.payment_allocations add check (concept in ('MORA','COMPENSATORY','PRINCIPAL') and amount>0 and base_amount>0 and days_applied>=0 and applied_daily_rate>=0);

-- Contract and historical snapshot rows cannot be rewritten, even by future services.
create function private.immutable_row() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'Registro histórico inmutable.' using errcode='22023'; end $$;
create function private.sale_history() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if (to_jsonb(new)-'status')=(to_jsonb(old)-'status') and old.status='ACTIVE' and new.status='PAID' then return new; end if;
 end if;
 raise exception 'Contrato histórico inmutable.' using errcode='22023';
end $$;
create trigger immutable_sale before update or delete on public.credit_sale for each row execute function private.sale_history();
create trigger immutable_sale_item before update or delete on public.credit_sale_item for each row execute function private.immutable_row();
create trigger immutable_statement before update or delete on public.payment_statement for each row execute function private.immutable_row();
create trigger immutable_statement_item before update or delete on public.statement_item for each row execute function private.immutable_row();
create trigger immutable_payment before update or delete on public.payment for each row execute function private.immutable_row();
create trigger immutable_allocation before update or delete on public.payment_allocations for each row execute function private.immutable_row();
create trigger immutable_cap before update or delete on public.rate_cap for each row execute function private.immutable_row();
create function private.conditions_history() returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' then
    if (to_jsonb(new)-'valid_until')=(to_jsonb(old)-'valid_until') and old.valid_until is null and new.valid_until>old.valid_from then return new; end if;
  end if;
  raise exception 'Solo se permite cerrar la vigencia de condiciones históricas.' using errcode='22023';
end $$;
create trigger conditions_history before update or delete on public.credit_conditions for each row execute function private.conditions_history();
create function private.schedule_history() returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' then
    if (to_jsonb(new)-'status')=(to_jsonb(old)-'status') and old.status='PENDING' and new.status='PAID' then return new; end if;
  end if;
  raise exception 'Cronograma contractual inmutable.' using errcode='22023';
end $$;
create trigger schedule_history before update or delete on public.payment_schedule for each row execute function private.schedule_history();

create function private.financial_read(sid uuid,cid uuid) returns boolean language sql stable security definer set search_path='' as $$
  select private.active_user() and (private.merchant(sid) or exists(select 1 from public.customer c join public.store s on s.id=c.store_id
    where c.id=cid and c.store_id=sid and c.user_id=auth.uid() and c.status='ACTIVE' and s.status in ('ACTIVE','INACTIVE')));
$$;
-- No direct financial writes: every mutation passes through a checked transaction RPC.
do $$ declare t text; begin
  foreach t in array array['store_defaults','credit_conditions','product_service','credit_sale','credit_sale_item','payment_schedule','payment_statement','statement_item','payment','payment_allocations','rate_cap'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    if t='rate_cap' then
      execute format('create policy financial_select on public.%I for select to authenticated using (private.active_user())',t);
    elsif t in ('store_defaults','product_service') then
      execute format('create policy financial_select on public.%I for select to authenticated using (private.merchant(store_id))',t);
    elsif t='credit_sale_item' then
      execute 'create policy financial_select on public.credit_sale_item for select to authenticated using (exists(select 1 from public.credit_sale s where s.id=sale_id and private.financial_read(s.store_id,s.customer_id)))';
    else
      execute format('create policy financial_select on public.%I for select to authenticated using (private.financial_read(store_id,customer_id))',t);
    end if;
  end loop;
end $$;
commit;
